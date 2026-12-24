#include <iostream>
using namespace std;

int main()
{
    int toplam = 0;
    for (int i = 1; i <= 5; i++)
    {
        if (i == 3)
        {
            continue;
        }
        if (i == 5)
        {
            break;
        }
        toplam = toplam + i;
    }
    cout << toplam << endl;
    return 0;
}
