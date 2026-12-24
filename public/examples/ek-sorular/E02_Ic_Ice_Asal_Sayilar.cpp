#include <iostream>
using namespace std;

int main()
{
    for (int n = 2; n <= 20; n++)
    {
        int adet = 0;
        for (int j = 1; j <= n; j++)
        {
            if (n % j == 0)
            {
                adet++;
            }
        }
        if (adet == 2)
        {
            cout << n << " ";
        }
    }
    return 0;
}
