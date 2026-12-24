#include <iostream>
using namespace std;

int main()
{
    int a[6] = {12, 15, 15, 11, 18, 20};
    int adet = 0;
    int en = 0;
    for (int i = 1; i < 6; i++)
    {
        int fark = a[i] - a[i - 1];
        if (fark > 0)
        {
            adet++;
        }
        if (fark > en)
        {
            en = fark;
        }
    }
    cout << adet << " " << en;
    return 0;
}
